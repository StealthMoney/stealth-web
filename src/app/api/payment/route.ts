import { NextRequest, NextResponse } from "next/server"
import endpoints from "@/config/endpoints"
import { auth } from "@/auth"
import { backendFetch } from "@/lib/backend-fetch"
import { forwardBackendResponse } from "@/lib/proxy-response"

export async function POST(request: Request) {
	const url = endpoints().payment["get-details"]
	const payload = await request.json()

	try {
		const session = await auth()
		if (!session?.accessToken) {
			return NextResponse.json(
				{ success: false, message: "Unauthorized" },
				{ status: 401 }
			)
		}
		const res = await backendFetch(url, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${session.accessToken}`,
			},
			body: JSON.stringify({
				narration: payload.narration,
				walletAddress: payload.walletAddress,
				assetCurrency: payload.assetCurrency,
				network: payload.network,
				amount: payload.amount,
			}),
		})
		if (!res.ok) {
			return forwardBackendResponse(res)
		}
		const data = await res.json()
		return NextResponse.json(
			{ success: true, message: "Transaction successful", data },
			{ status: 201 }
		)
	} catch (error) {
		return NextResponse.json(
			{ success: false, message: "User not created" },
			{ status: 500 }
		)
	}
}
