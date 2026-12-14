// A building-wide broker listing. This record has no unit IDs or signed
// lease terms. A level selected in the viewer is only a location of interest.
export const listing = {
  page: 'https://maisonoffice.vn/en/ho-chi-minh/district-2/the-hallmark/',
  observed: '14 Dec 2026',
  minimum: 47,
  maximum: 51,
  service: 7.5,
  vat: 10,
} as const
export const contact = {
  brochure: 'https://thehallmark.vn/wp-content/uploads/2025/08/The-Hallmark-E-Brochure-Full_VN1.pdf',
  address: 'info@thehallmark.vn',
  phone: '+84779911567',
  display: '+84 77 99 11 567',
} as const
export function monthly(area: number) {
  if (
    !Number.isFinite(area) ||
    area < 0.01 ||
    area > 54500 ||
    Math.abs(area * 100 - Math.round(area * 100)) > 1e-6
  )
    return null
  const fee = area * listing.service
  const start = area * listing.minimum,
    end = area * listing.maximum
  return { fee, base: [start, end], total: [start + fee, end + fee] }
}
export function viewingText(form: FormData) {
  const field = (key: string) =>
    String(form.get(key) ?? '')
      .trim()
      .replace(/[\r\n]+/g, ' ')
  return [
    'Dear The Hallmark team,',
    '',
    'I would like to arrange a viewing at 15 Tran Bach Dang, Thu Thiem, Ho Chi Minh City.',
    '',
    'Space of interest — ' + field('Location'),
    'Preferred date in Vietnam — ' + field('Date'),
    ...(field('Area') ? ['Requested area — ' + field('Area') + ' m²'] : []),
    '',
    'Please confirm a time and advise on the available spaces, net leasable areas, current rent and charges for this level.',
    '',
    'Thank you,',
    field('Name'),
    field('Email'),
  ].join('\r\n')
}
export function mailDraft(label: string, body: string) {
  const subject = 'The Hallmark · Viewing request · ' + label
  return (
    'mailto:' +
    contact.address +
    '?subject=' +
    encodeURIComponent(subject) +
    '&body=' +
    encodeURIComponent(body)
  )
}
