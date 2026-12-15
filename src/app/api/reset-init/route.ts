import endpoints from "@/config/endpoints"
import { NextResponse } from "next/server"
import { backendFetch } from "@/lib/backend-fetch"
import { forwardBackendResponse } from "@/lib/proxy-response"

export async function POST(request: Request) {
	const url = endpoints().auth["init-reset-password"]
	const payload = await request.json()
	if (!payload) {
		return NextResponse.json(
			{ success: false, message: "Invalid JSON body!" },
			{ status: 400 }
		)
	}
	try {
		const res = await backendFetch(url, {
			method: "POST",
			body: JSON.stringify(payload),
			headers: {
				"Content-Type": "application/json",
				...(request.headers.get("x-recaptcha-token")
					? { "X-Recaptcha-Token": request.headers.get("x-recaptcha-token")! }
					: {}),
			},
		})
		if (res.status === 200 || res.ok) {
			return NextResponse.json(
				{
					success: true,
					message: "A reset mail has been sent to your email address!",
				},
				{ status: 201 }
			)
		} else {
			return forwardBackendResponse(res)
		}
	} catch (error) {
		return NextResponse.json(
			{ success: false, message: "Internal server error!" },
			{ status: 500 }
		)
	}
}
