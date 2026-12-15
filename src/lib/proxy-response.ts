const PASSTHROUGH_HEADERS = [
	"content-type",
	"retry-after",
	"x-ratelimit-limit",
	"x-ratelimit-remaining",
]

export const backendResponseHeaders = (response: Response) => {
	const headers = new Headers()
	for (const name of PASSTHROUGH_HEADERS) {
		const value = response.headers.get(name)
		if (value) headers.set(name, value)
	}
	headers.set("cache-control", "no-store")
	return headers
}

export const forwardBackendResponse = async (response: Response) =>
	new Response(await response.arrayBuffer(), {
		status: response.status,
		headers: backendResponseHeaders(response),
	})
