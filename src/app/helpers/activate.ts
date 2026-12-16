"use server"
import endpoints from "@/config/endpoints"
import { backendFetch } from "@/lib/backend-fetch"

export const activate = async (key: string) => {
	try {
		const url = endpoints(key).user.activate
		const res = await backendFetch(`${url}`, {
			method: "GET",
			headers: { "Content-Type": "application/json" },
		})
		if (!res.ok) {
			throw new Error("Activation failed!")
		}
		return {
			status: 200,
			message: "Activation successful!",
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : "Activation failed!"
		const errorInfo = {
			status: 500,
			message,
		}
		return errorInfo
	}
}
