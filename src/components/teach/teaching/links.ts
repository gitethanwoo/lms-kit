/** Keep the course on links between the teaching screens. */
export function withCourse(href: string, courseSlug: string) {
  const [path, query = ''] = href.split('?')
  const params = new URLSearchParams(query)
  params.set('course', courseSlug)
  return `${path}?${params.toString()}`
}
