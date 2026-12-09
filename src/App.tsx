import { useCallback, useEffect, useState } from 'react'
import { endTrip, loadActiveTrip, loadPassport, startTrip, type Passport, type Trip } from './store.ts'
import type { Route } from './data/routes.ts'
import PassportSetup from './screens/PassportSetup.tsx'
import Board from './screens/Board.tsx'
import Ticket from './screens/Ticket.tsx'
import SeatMap from './screens/SeatMap.tsx'
import Flight from './screens/Flight.tsx'
import Landed from './screens/Landed.tsx'
import PassportBook from './screens/PassportBook.tsx'
import { askNotify, notify, setupApp, startCloudSync } from './claude.ts'

type Booking = { route: Route; seat: string | null; issuedAt: Date; step: 'ticket' | 'seat' }

export default function App() {
  const [passport, setPassport] = useState<Passport | null>(() => loadPassport())
  const [booking, setBooking] = useState<Booking | null>(null)
  // 새로고침해도 날던 비행을 이어서 보여 준다
  const [trip, setTrip] = useState<Trip | null>(() => loadActiveTrip())
  // 여권 보기. freshId가 있으면 그 도장이 방금 찍힌 것처럼 보여 준다.
  const [book, setBook] = useState<{ freshId: string | null } | null>(null)

  useEffect(() => {
    setupApp()
    startCloudSync(() => {
      setPassport(loadPassport())
      setTrip(loadActiveTrip())
    })
  }, [])

  // 화면이 바뀌면 맨 위부터 보여 준다(긴 전광판 아래쪽을 누르고 넘어와도 '← 뒤로'가 보이게)
  const screen = !passport ? 'setup' : trip ? trip.status : book ? 'book' : booking ? booking.step : 'board'
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  const arrive = useCallback(() => {
    if (!trip || trip.status !== 'flying') return
    setTrip(endTrip(trip, 'arrived', trip.minutes))
    notify(`${trip.city}에 도착했어요. ${trip.minutes}분 집중 완료!`)
  }, [trip])

  if (!passport) return <PassportSetup onDone={setPassport} />

  if (trip) {
    if (trip.status === 'flying') {
      return (
        <Flight
          trip={trip}
          onArrive={arrive}
          onDivert={(flown) => setTrip(endTrip(trip, 'diverted', flown))}
        />
      )
    }
    return (
      <Landed
        trip={trip}
        onDone={() => {
          setBook({ freshId: trip.id })
          setTrip(null)
        }}
      />
    )
  }

  if (book) return <PassportBook passport={passport} freshId={book.freshId} onBack={() => setBook(null)} />

  if (!booking) {
    return <Board passport={passport} onPassport={() => setBook({ freshId: null })} onPick={(route) => setBooking({ route, seat: null, issuedAt: new Date(), step: 'ticket' })} />
  }

  const update = (patch: Partial<Booking>) => setBooking({ ...booking, ...patch })

  if (booking.step === 'seat') {
    return (
      <SeatMap
        route={booking.route}
        initial={booking.seat}
        onPick={(seat) => update({ seat, step: 'ticket' })}
        onBack={() => update({ step: 'ticket' })}
      />
    )
  }

  return (
    <Ticket
      passport={passport}
      route={booking.route}
      seat={booking.seat}
      issuedAt={booking.issuedAt}
      onSeat={() => update({ step: 'seat' })}
      onBoard={() => {
        const { route, seat } = booking
        if (!seat) return
        askNotify()
        const { flight, from, to, city, cityEn, minutes } = route
        setTrip(startTrip({ flight, from, to, city, cityEn, minutes, seat }))
        setBooking(null)
      }}
      onBack={() => setBooking(null)}
    />
  )
}
