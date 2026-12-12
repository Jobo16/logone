export async function api<T>(path: string, data?: unknown): Promise<T> {
  const res = await fetch('/api/' + path, data === undefined ? {} : {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
  const body = await res.json() as { error?: string }
  if (!res.ok) throw new Error(body.error || '请求失败')
  return body as T
}
