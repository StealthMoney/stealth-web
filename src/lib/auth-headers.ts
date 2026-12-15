import "server-only"

import { auth } from "@/auth"

export const getAuthHeaders = async (isJson: boolean = true) => {
	const session = await auth()
	if (!session?.accessToken) return null

	const headers: Record<string, string> = {
		Authorization: `Bearer ${session.accessToken}`,
	}
	if (isJson) headers["Content-Type"] = "application/json"
	return headers
}
