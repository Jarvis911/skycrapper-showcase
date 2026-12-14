import { ArrowRight, ArrowUpRight, Mail } from 'lucide-react'
import { listing, contact, monthly, mailDraft } from '../leasing'
import { level } from '../model'

const format = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})
const usd = (amount: number) => format.format(amount)
const range = ([a, b]: number[]) => usd(a) + '–' + usd(b)

export function Costs({
  floor,
  area,
  setArea,
  book,
}: {
  floor: number
  area: string
  setArea: (value: string) => void
  book: () => void
}) {
  const estimate = monthly(Number(area))
  const invalid = area !== '' && !estimate
  return (
    <div className="costView">
      <div className="costSource">
        <span>Asking range</span>
        <a href={listing.page} target="_blank" rel="noreferrer">
          Maison Office <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="costPrice">
        {range([listing.minimum, listing.maximum])} <small>USD / m² / month</small>
      </div>
      <p>
        Building-wide office listing viewed on {listing.observed}. Ask leasing to confirm rates, available
        space and net area on Floor {level(floor)}.
      </p>
      <label htmlFor="area">
        Area you need in m²
        <input
          id="area"
          type="number"
          min="0.01"
          max="54500"
          step=".01"
          inputMode="decimal"
          placeholder="Enter desired area"
          value={area}
          aria-invalid={invalid}
          onChange={(event) => setArea(event.target.value)}
        />
      </label>
      <div className="costBreakdown" aria-live="polite">
        {invalid ? (
          <p>Enter 0.01 to 54,500 m² with up to two decimal places.</p>
        ) : (
          <>
            <div>
              <span>Rent</span>
              <strong>
                {estimate ? range(estimate.base) : range([listing.minimum, listing.maximum]) + ' / m²'}
              </strong>
            </div>
            <div>
              <span>Service charge</span>
              <strong>{estimate ? usd(estimate.fee) : '$' + listing.service.toFixed(2) + ' / m²'}</strong>
            </div>
            <div className="costTotal">
              <span>
                Monthly estimate
                <br />
                <small>Before VAT</small>
              </span>
              <strong>
                {estimate
                  ? range(estimate.total)
                  : range([listing.minimum + listing.service, listing.maximum + listing.service]) + ' / m²'}
              </strong>
            </div>
          </>
        )}
      </div>
      <p>
        Parking, overtime and tax are separate. The listing quotes {listing.vat}% VAT. A proposal from
        leasing will confirm the applicable terms.
      </p>
      <button type="button" className="cta" disabled={invalid} onClick={book}>
        Ask about Floor {level(floor)}
        <ArrowRight size={17} />
      </button>
      <div className="costContact">
        <a href={'tel:' + contact.phone}>{contact.display}</a>
        <a href={contact.brochure + '#page=27'} target="_blank" rel="noreferrer">
          Contact source <ArrowUpRight size={14} />
        </a>
      </div>
    </div>
  )
}

export function Draft({
  draft,
  subject,
  download,
  edit,
}: {
  draft: string
  subject: string
  download: string
  edit: () => void
}) {
  return (
    <div className="draft">
      <p>
        Review your request for {contact.address}. Your email app will open a draft. You decide when to send
        it. The visit is pending confirmation.
      </p>
      <pre>{draft}</pre>
      <a className="cta" href={mailDraft(subject, draft)}>
        <Mail size={17} /> Open email draft
      </a>
      <div className="draftActions">
        <button type="button" onClick={edit}>
          Edit details
        </button>
        <a href={'data:text/plain;charset=utf-8,' + encodeURIComponent(draft)} download={download}>
          Download request
        </a>
      </div>
    </div>
  )
}
