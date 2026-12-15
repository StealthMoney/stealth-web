import { NextRequest, NextResponse } from "next/server"
import endpoints from "@/config/endpoints"
import { backendFetch } from "@/lib/backend-fetch"
import { forwardBackendResponse } from "@/lib/proxy-response"

export async function GET(request: NextRequest) {
	const key = request.nextUrl.searchParams.get("key")
	if (!key) {
		return NextResponse.json(
			{ success: false, message: "Invalid activation key!" },
			{ status: 400 }
		)
	}
	const url = endpoints(encodeURIComponent(key)).user.activate
	try {
		const res = await backendFetch(url, {
			method: "GET",
		})
		if (res.status === 201 || res.ok) {
			return NextResponse.json(
				{ success: true, message: "Your account has been activated!" },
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
