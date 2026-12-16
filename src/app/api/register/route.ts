import endpoints from "@/config/endpoints"
import { NextResponse } from "next/server"
import { backendFetch } from "@/lib/backend-fetch"
import { backendResponseHeaders } from "@/lib/proxy-response"

export async function POST(request: Request) {
	const url = endpoints().user.register

	let userData
	try {
		userData = await request.json()
	} catch {
		return NextResponse.json(
			{ success: false, message: "Bad input" },
			{ status: 400 }
		)
	}

	try {
		const res = await backendFetch(url, {
			body: JSON.stringify(userData),
			headers: {
				"Content-Type": "application/json",
				...(request.headers.get("x-recaptcha-token")
					? { "X-Recaptcha-Token": request.headers.get("x-recaptcha-token")! }
					: {}),
			},
			method: "POST",
		})

		let data = null
		try {
			data = await res.json()
		} catch {
			data = null
		}

		if (!res.ok) {
			return NextResponse.json(
				{
					success: false,
					message: data?.message || "Request failed",
					error: data?.error,
				},
				{ status: res.status, headers: backendResponseHeaders(res) }
			)
		}

		return NextResponse.json(
			{ success: true, message: "User created" },
			{ status: 201 }
		)
	} catch (error) {
		console.error(
			"Register route failed",
			error instanceof Error ? error.name : "unknown"
		)
		return NextResponse.json(
			{ success: false, message: "User not created" },
			{ status: 500 }
		)
	}
}
