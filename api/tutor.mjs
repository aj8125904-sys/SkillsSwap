import tutorModule from '../tutor-handler.cjs'

const tutor = tutorModule.createTutorHandler()

export default {
  async fetch(request) {
    const body = request.method === 'POST' ? await request.text() : ''
    const headers = Object.fromEntries(request.headers.entries())
    const result = await tutor({
      method: request.method,
      headers,
      body,
      ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    })
    return new Response(JSON.stringify(result.body), {status: result.status, headers: result.headers})
  }
}
