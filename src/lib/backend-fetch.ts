import "server-only"

import { createHmac } from "node:crypto"
import { isIP } from "node:net"
import { headers as requestHeaders } from "next/headers"

const CLIENT_IP_HEADER = "X-Stealth-Client-IP"
const TIMESTAMP_HEADER = "X-Stealth-Proxy-Timestamp"
const SIGNATURE_HEADER = "X-Stealth-Proxy-Signature"

const backendBaseUrl = () => {
	const value =
		process.env.NODE_ENV === "development"
			? process.env.STEALTH_ENDPOINT_DEV
			: process.env.STEALTH_ENDPOINT_PROD
	if (!value) throw new Error("Missing server-only Stealth backend endpoint")
	return new URL(value.endsWith("/") ? value : `${value}/`)
}

const normalizeIp = (value: string) => {
	const candidate = value
		.trim()
		.replace(/^\[|\]$/g, "")
		.split("%")[0]
	const version = isIP(candidate)
	if (version === 4) {
		return candidate
			.split(".")
			.map((part) => String(Number(part)))
			.join(".")
	}
	if (version === 6) {
		const normalized = new URL(`http://[${candidate}]`).hostname
			.slice(1, -1)
			.toLowerCase()
		const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(normalized)
		if (mapped) {
			const high = Number.parseInt(mapped[1], 16)
			const low = Number.parseInt(mapped[2], 16)
			return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`
		}
		return normalized
	}
	throw new Error("Invalid client IP from Vercel")
}

const resolveClientIp = (headers: Headers) => {
	const forwarded =
		headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for")
	if (!forwarded) {
		if (process.env.VERCEL === "1") {
			throw new Error("Vercel did not supply a client IP")
		}
		return "127.0.0.1"
	}
	return normalizeIp(forwarded.split(",", 1)[0])
}

export const backendFetch = async (
	input: string | URL,
	init: RequestInit = {},
	incomingHeaders?: Headers
) => {
	const baseUrl = backendBaseUrl()
	const url = new URL(input.toString(), baseUrl)
	if (
		url.origin !== baseUrl.origin ||
		!url.pathname.startsWith(baseUrl.pathname)
	) {
		throw new Error("Refusing to proxy a request outside the configured backend")
	}

	const secret = process.env.STEALTH_PROXY_SIGNING_SECRET
	if (!secret || secret.length < 32) {
		throw new Error(
			"STEALTH_PROXY_SIGNING_SECRET must contain at least 32 characters"
		)
	}

	const sourceHeaders = incomingHeaders ?? (await requestHeaders())
	const clientIp = resolveClientIp(sourceHeaders)
	const method = (init.method ?? "GET").toUpperCase()
	const timestamp = Math.floor(Date.now() / 1000).toString()
	const canonical = ["v1", method, url.pathname, clientIp, timestamp].join("\n")
	const signature = createHmac("sha256", secret)
		.update(canonical, "utf8")
		.digest("base64url")
	const outgoingHeaders = new Headers(init.headers)
	outgoingHeaders.set(CLIENT_IP_HEADER, clientIp)
	outgoingHeaders.set(TIMESTAMP_HEADER, timestamp)
	outgoingHeaders.set(SIGNATURE_HEADER, signature)

	return fetch(url, { ...init, headers: outgoingHeaders })
}
