"use client"

import { useRef, useState, useEffect } from "react"
import Button from "../shared/button"
import Image from "next/image"
import type { Step2Props } from "@/types/kyc"
import * as faceapi from "face-api.js"
import { motion } from "framer-motion"
import * as tf from "@tensorflow/tfjs-core"
import { useMutation } from "@tanstack/react-query"
import { verifyface } from "@/config/preambly"
import Spinner from "../spinner"
import CustomDialog from "../dialog"

export default function Step2({
	updateKycForm,
	formError,
	updateFormErrors,
	formValues,
}: Step2Props) {
	const videoRef = useRef<HTMLVideoElement>(null)
	const [stream, setStream] = useState<MediaStream | null>(null)
	const [isCameraActive, setIsCameraActive] = useState(false)
	// const [buttonText, setButtonText] = useState("Start Camera")
	const buttonText = isCameraActive ? "Take Selfie" : "Start Camera"
	// const [errorMessage, setErrorMessage] = useState("")
	const [localError, setLocalError] = useState("")
	const errorMessage = formError.faceCard || localError
	const [isFaceDetected, setIsFaceDetected] = useState(false)
	const [isModelLoaded, setIsModelLoaded] = useState(false)
	const image = formValues.faceCard
	const [open, setOpen] = useState<boolean>(false)

	useEffect(() => {
		const loadModels = async () => {
			try {
				await tf.setBackend("webgl")
				await tf.ready()

				await faceapi.nets.tinyFaceDetector.loadFromUri("/models")

				await faceapi.nets.faceLandmark68TinyNet.loadFromUri("/models")

				await faceapi.nets.faceRecognitionNet.loadFromUri("/models")

				setIsModelLoaded(true)
			} catch {
				console.error("Error loading face detection models")
				setLocalError(
					"Failed to load face detection models. Please refresh the page."
				)
			}
		}

		loadModels()

		return () => {
			if (stream) {
				stream.getTracks().forEach((track) => track.stop())
			}
		}
	}, [stream])

	const startCamera = async () => {
		setIsCameraActive(true)

		try {
			const mediaStream = await navigator.mediaDevices.getUserMedia({
				video: {
					width: { ideal: 1280 },
					height: { ideal: 720 },
					facingMode: "user",
				},
			})

			if (videoRef.current) {
				videoRef.current.srcObject = mediaStream
				videoRef.current.onloadedmetadata = () => {
					videoRef.current?.play()
					setIsCameraActive(true)
					setStream(mediaStream)
					setLocalError("")

					// small delay to ensure the video is fully playing
					setTimeout(() => {
						startFaceDetection()
					}, 500)
				}
			} else {
				setLocalError("Failed to initialize camera. Please try again.")
			}
		} catch {
			console.error("Error accessing camera")
			setLocalError("Camera access denied. Please enable camera permissions.")
			updateFormErrors({
				faceCard: "Camera access denied. Please enable camera permissions.",
			})
		}
	}

	const detectfaceLogic = async () => {
		if (!videoRef.current) return

		const detections = await faceapi
			.detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
			.withFaceLandmarks(true)

		if (detections) {
			setIsFaceDetected(true)
			setLocalError("")
		} else {
			setIsFaceDetected(false)
			setLocalError(
				"No face detected or face not clear. Please adjust your position."
			)
		}
	}

	const startFaceDetection = () => {
		if (!videoRef.current || !isModelLoaded) return

		const detectFace = async () => {
			if (videoRef.current) {
				try {
					detectfaceLogic()
				} catch {
					console.error("Error during face detection")
					setIsFaceDetected(false)
					setLocalError("Face detection failed. Please try again.")
				}
			}

			// Continue the loop only if the camera is still active
			if (isCameraActive) {
				requestAnimationFrame(detectfaceLogic)
			}
		}

		// Start the face detection loop
		detectFace()
	}

	useEffect(() => {
		setInterval(() => {
			if (isCameraActive) {
				requestAnimationFrame(detectfaceLogic)
			}
		}, 100)
	})

	const takePhoto = async () => {
		if (!videoRef.current || !isFaceDetected) return

		try {
			const canvas = document.createElement("canvas")
			canvas.width = videoRef.current.videoWidth
			canvas.height = videoRef.current.videoHeight

			const ctx = canvas.getContext("2d")
			if (!ctx) return

			// Draw the current video frame
			ctx.drawImage(videoRef.current, 0, 0)

			// Convert to blob and create file
			canvas.toBlob(
				async (blob) => {
					if (blob) {
						const file = new File([blob], "selfie.jpg", { type: "image/jpeg" })

						updateKycForm({
							target: {
								name: "faceCard",
								value: file,
							},
						} as any)
						mutate({ image: file, bvn: formValues.Bvn })

						// Cleanup camera
						if (stream) {
							stream.getTracks().forEach((track) => track.stop())
						}
						setIsCameraActive(false)
						setLocalError("")
					}
				},
				"image/jpeg",
				0.9
			)
			setIsCameraActive(false)
		} catch {
			console.error("Error capturing photo")
			setLocalError("Failed to capture photo. Please try again.")
			setIsCameraActive(false)
		}
	}

	const handleCameraAction = async () => {
		if (isCameraActive) {
			if (isFaceDetected) {
				await takePhoto()
			} else {
				setLocalError(
					"No face detected or face not clear. Please adjust your position."
				)
			}
		} else {
			await startCamera()
		}
	}

	const { mutate, data, isPending } = useMutation({
		mutationFn: async ({ image, bvn }: { image: File; bvn: string }) =>
			await verifyface({ image, bvn }),
		onSuccess: (data) => {
			if (data?.status) {
				setOpen(true)
			}
		},
		onError: () => {
			console.error("KYC verification failed")
		},
	})

	const handleModal = (value: boolean) => {
		setOpen(value)
		if (data?.status?.toLowerCase() === "verified") {
			setTimeout(() => window.location.reload(), 2000)
		}
	}

	return (
		<section className="flex min-h-screen w-full items-center justify-center">
			<div className="my-8 mt-24 flex w-full flex-col md:w-2/4">
				{!open && (
					<div className="w-full">
						<h1 className="text-[20px] font-bold lg:text-[28px]">
							Complete your KYC (2/2)
						</h1>
						<p className="text-[12px] lg:text-[16px]">
							Take your liveness test to complete the KYC registration.
						</p>
					</div>
				)}

				{!isPending && (
					<>
						<div className="relative flex min-h-[400px] items-center justify-center">
							<div className="flex min-h-[200px] min-w-[200px] items-center justify-center overflow-hidden rounded-3xl border border-[#494949] px-8 py-12">
								{!isCameraActive ? (
									<Image
										src="/cameraface.svg"
										alt="face camera"
										width={100}
										height={100}
										className="z-10 lg:w-2/4"
									/>
								) : (
									<video
										ref={videoRef}
										autoPlay
										playsInline
										className="absolute z-10 h-[48%] w-[52%] rounded-3xl object-cover max-sm:w-[65%] md:w-[68%] lg:w-[38%]"
									/>
								)}
							</div>

							{!isFaceDetected && (
								<motion.span
									className={`absolute z-20 inline-block h-[0.2%] w-[50%] ${
										isCameraActive ? "bg-[#494949]" : "bg-[#F7931A]"
									} max-sm:w-[65%] md:w-[65%] lg:w-[40%]`}
									animate={{
										y: ["500%", "10000%", "-10000%"],
									}}
									transition={{
										duration: 2,
										ease: "easeInOut",
										repeat: Number.POSITIVE_INFINITY,
									}}></motion.span>
							)}

							{/* Vertical Bar */}
							<div className="absolute inset-0 m-auto h-[60%] w-[30%] bg-[#010101]" />

							{/* Horizontal Bar */}
							<div className="absolute inset-0 m-auto h-[30%] w-[80%] bg-[#010101]" />
						</div>

						{(formError.faceCard || localError) && (
							<p className="mt-2 text-center text-red-500">
								{formError.faceCard || localError}
							</p>
						)}

						<div className="mt-6">
							<Button width="w-full" type="button" onClick={handleCameraAction}>
								<div className="flex items-center justify-center">
									<span className="text-[15px] font-bold lg:text-[20px]">
										{buttonText}
									</span>
									<Image
										src="/arrow-right-icon.svg"
										alt="continue"
										width={50}
										height={10}
										className="my-auto ml-4"
									/>
								</div>
							</Button>
						</div>
					</>
				)}

				{isPending && (
					<div className="flex h-[100px] w-full items-center justify-center">
						<Spinner />
					</div>
				)}
			</div>

			{!isPending && open && (
				<div className="z-50">
					<CustomDialog
						isOpen={open}
						onDismiss={() => handleModal(false)}
						title={
							data?.status?.toLowerCase() === "verified"
								? "Congratulations your kyc verification was successful 🎉"
								: " 😔 KYC verification failed, try again or contact support for more details if problem persists"
						}></CustomDialog>
				</div>
			)}
		</section>
	)
}
