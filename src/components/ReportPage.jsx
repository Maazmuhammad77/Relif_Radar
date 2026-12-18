import { useRef, useState } from 'react'
import { CheckCircle2, Phone, Send, Info } from 'lucide-react'
import { TYPES } from '../lib/analysis.js'
import { LOCATION_NAMES } from '../lib/locations.js'
import { PriorityBadge, TypeIcon } from './ui.jsx'

const EMPTY = { type: '', location: '', description: '', affected: '' }

export default function ReportPage({ onSubmit, onOpenDashboard }) {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(null)
  const formRef = useRef(null)
  const submissionLocked = useRef(false)

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = (e) => {
    e.preventDefault()
    if (submissionLocked.current) return
    const errs = {}
    if (!TYPES.includes(form.type)) errs.type = 'Choose the type of emergency.'
    if (!form.location.trim()) errs.location = 'Enter the area or city.'
    if (!form.description.trim()) errs.description = 'Describe what is happening.'
    if (form.affected !== '' && (Number(form.affected) < 0 || !Number.isFinite(Number(form.affected))))
      errs.affected = 'Enter zero or a positive number, or leave it empty.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    // Lock immediately so another submit cannot reuse this form before React renders.
    submissionLocked.current = true
    let created
    try {
      created = onSubmit(form)
    } catch {
      submissionLocked.current = false
      setErrors({ submit: 'Your report could not be saved. Enable browser storage or free up space, then try again.' })
      return
    }
    setSubmitted(created)
    setForm(EMPTY)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(() => formRef.current?.querySelector('input,button')?.focus(), 400)
  }

  if (submitted) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8" role="status" aria-live="polite">
          <CheckCircle2 size={44} className="text-emerald-600" aria-hidden />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Your report has been received</h1>
          <p className="mt-2 text-slate-600">
            Thank you. Response coordinators can now see this report on their dashboard.
          </p>

          <dl className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
            <Row label="Reference">
              <span className="font-mono font-semibold">{submitted.id}</span>
            </Row>
            <Row label="Emergency">
              <span className="inline-flex items-center gap-1.5"><TypeIcon type={submitted.type} size={16} />{submitted.type}</span>
            </Row>
            <Row label="Location">{submitted.location}</Row>
            <Row label="Suggested priority">
              <PriorityBadge priority={submitted.priority} />
            </Row>
          </dl>

          <p className="mt-5 flex gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              This report is <strong>not yet verified</strong> and <strong>no rescue team has been dispatched</strong> automatically.
              If anyone is in immediate danger, call <strong>Rescue 1122</strong> now.
            </span>
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => {
                submissionLocked.current = false
                setSubmitted(null)
              }}
              className="h-12 flex-1 rounded-xl bg-[#2f5d8c] px-5 font-semibold text-white hover:bg-[#264d75]"
            >
              Report another
            </button>
            <button
              onClick={onOpenDashboard}
              className="h-12 flex-1 rounded-xl border border-slate-300 bg-white px-5 font-semibold text-slate-800 hover:bg-slate-50"
            >
              View dashboard
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main>
      {/* Intro */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            Report an Emergency.
            <br />
            <span className="text-[#2f5d8c]">Help Reach Those Who Need It.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Tell us what is happening and where. Your report goes straight to response coordinators so they can
            see which areas need help first.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              onClick={scrollToForm}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-red-600 px-7 text-lg font-semibold text-white hover:bg-red-700"
            >
              <Send size={20} aria-hidden /> Report an Emergency
            </button>
            <a
              href="tel:1122"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-xl border border-slate-300 px-6 font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Phone size={18} aria-hidden /> In danger now? Call 1122
            </a>
          </div>
        </div>
      </section>

      {/* Form */}
      <section ref={formRef} className="mx-auto max-w-3xl scroll-mt-20 px-4 py-8 sm:px-6 sm:py-12">
        <form onSubmit={submit} noValidate className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">Emergency report</h2>
          <p className="mt-1 text-sm text-slate-500">Takes less than a minute. Fields marked * are required.</p>

          {/* Type */}
          <fieldset className="mt-6">
            <legend className="text-sm font-semibold text-slate-900">Type of emergency *</legend>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {TYPES.map((t) => {
                const active = form.type === t
                return (
                  <label
                    key={t}
                    className={`flex h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 text-sm font-semibold ${
                      active
                        ? 'border-[#2f5d8c] bg-[#eef3f9] text-[#2f5d8c]'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="type"
                      value={t}
                      checked={active}
                      onChange={() => set('type', t)}
                      className="sr-only"
                    />
                    <TypeIcon type={t} size={24} />
                    {t}
                  </label>
                )
              })}
            </div>
            <FieldError msg={errors.type} />
          </fieldset>

          {/* Location */}
          <div className="mt-6">
            <label htmlFor="location" className="text-sm font-semibold text-slate-900">
              Location *
            </label>
            <p className="text-sm text-slate-500">Area, village or city — for example “Nowshera” or “Saddar, Karachi”.</p>
            <input
              id="location"
              list="known-locations"
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              autoComplete="address-level2"
              className={inputCls(errors.location)}
              placeholder="Area or city name"
            />
            <datalist id="known-locations">
              {LOCATION_NAMES.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <FieldError msg={errors.location} />
          </div>

          {/* Description */}
          <div className="mt-6">
            <label htmlFor="description" className="text-sm font-semibold text-slate-900">
              What is happening? *
            </label>
            <p className="text-sm text-slate-500">Mention if anyone is trapped, injured or in danger.</p>
            <textarea
              id="description"
              rows={4}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              className={inputCls(errors.description) + ' h-auto py-3'}
              placeholder="e.g. Water is rising fast and two families are stuck on their roof."
            />
            <FieldError msg={errors.description} />
          </div>

          {/* Affected */}
          <div className="mt-6">
            <label htmlFor="affected" className="text-sm font-semibold text-slate-900">
              Number of people affected <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="affected"
              type="number"
              inputMode="numeric"
              min="0"
              value={form.affected}
              onChange={(e) => set('affected', e.target.value)}
              className={inputCls(errors.affected) + ' sm:max-w-xs'}
              placeholder="Best estimate"
            />
            <FieldError msg={errors.affected} />
          </div>

          <button
            type="submit"
            className="mt-8 inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#2f5d8c] text-lg font-semibold text-white hover:bg-[#264d75]"
          >
            <Send size={20} aria-hidden /> Submit Report
          </button>
          <FieldError msg={errors.submit} />

          <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
            Reports are reviewed by coordinators and need verification. Submitting does not dispatch rescue services.
          </p>
        </form>
      </section>
    </main>
  )
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{children}</dd>
    </div>
  )
}

function FieldError({ msg }) {
  if (!msg) return null
  return <p className="mt-1.5 text-sm font-medium text-red-700" role="alert">{msg}</p>
}

const inputCls = (err) =>
  `mt-2 block h-12 w-full rounded-xl border bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#2f5d8c] focus:outline-none focus:ring-2 focus:ring-[#2f5d8c]/25 ${
    err ? 'border-red-500' : 'border-slate-300'
  }`
