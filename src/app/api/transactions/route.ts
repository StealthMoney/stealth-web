import { NextResponse } from "next/server"
import endpoints from "@/config/endpoints"
import { auth } from "@/auth"
import { backendFetch } from "@/lib/backend-fetch"
import { forwardBackendResponse } from "@/lib/proxy-response"

export async function GET(request: Request) {
	try {
		const session = await auth()
		if (!session?.accessToken) {
			return NextResponse.json(
				{ success: false, message: "Unauthorized" },
				{ status: 401 }
			)
		}
		const url = endpoints().transactions.list
		const res = await backendFetch(url, {
			method: "GET",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${session.accessToken}`,
			},
		})
		if (res.ok) {
			return NextResponse.json(
				{
					success: true,
					message: "Transactions retrieved!",
					data: await res.json(),
				},
				{ status: 201 }
			)
		} else {
			return forwardBackendResponse(res)
		}
	} catch (error) {
		return NextResponse.json(
			{ success: false, message: "Internal server error" },
			{ status: 500 }
		)
	}
}
