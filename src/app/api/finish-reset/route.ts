import { NextResponse } from "next/server"
import endpoints from "@/config/endpoints"
import { backendFetch } from "@/lib/backend-fetch"
import { forwardBackendResponse } from "@/lib/proxy-response"

export async function POST(request: Request) {
	const url = endpoints().auth["finish-reset-password"]
	const payload = await request.json()
	try {
		const res = await backendFetch(url, {
			method: "POST",
			body: JSON.stringify(payload),
			headers: {
				"Content-Type": "application/json",
			},
		})
		if (res.status === 201 || res.ok) {
			return NextResponse.json(
				{
					success: true,
					message: "your password has been reset!!",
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
