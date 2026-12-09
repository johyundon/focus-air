import { useState } from 'react'
import { createPassport, type Passport } from '../store.ts'

export default function PassportSetup({ onDone }: { onDone: (p: Passport) => void }) {
  const [name, setName] = useState('')
  const ready = name.trim().length > 0

  return (
    <main className="setup">
      <div className="passport-cover" aria-hidden="true">
        <span className="cover-top">대한민국 집중 항공</span>
        <svg className="cover-emblem" viewBox="0 0 64 64">
          <g fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="32" cy="32" r="22" />
            <ellipse cx="32" cy="32" rx="10" ry="22" />
            <path d="M10 32 H54 M14 21 H50 M14 43 H50" />
          </g>
        </svg>
        <span className="cover-title">여권</span>
        <span className="cover-sub">PASSPORT</span>
      </div>

      <form
        className="setup-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) onDone(createPassport(name))
        }}
      >
        <p className="eyebrow">여권 발급 신청</p>
        <h1>집중 여행을 떠나려면 여권부터 만들어요</h1>
        <p className="setup-help">
          이름은 여권 첫 장에 찍혀요. 비행을 마칠 때마다 이 여권에 도착 도장이 쌓여요.
        </p>
        <label className="field">
          <span>성명 / Name</span>
          <input
            autoFocus
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="HONG GILDONG"
          />
        </label>
        <button className="btn-primary" disabled={!ready}>여권 발급받기</button>
      </form>
    </main>
  )
}
