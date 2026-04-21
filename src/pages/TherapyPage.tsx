import { useEffect, useState } from 'react';
import { CreditCard, UserRound } from 'lucide-react';
import {
  confirmPayment,
  createAppointment,
  createPaymentIntent,
  listMyAppointments,
  listTherapists,
  listTherapistSlots,
} from '@/lib/therapyApi';

type Therapist = {
  id: string;
  name: string;
  specialization: string;
  bio: string;
  hourlyRate: number;
};

type Slot = {
  id: string;
  therapistId: string;
  startAt: string;
  endAt: string;
  booked: boolean;
};

type Appointment = {
  id: string;
  status: string;
  createdAt: string;
  therapist: { id: string; name: string; specialization: string };
  slot: { id: string; startAt: string; endAt: string };
  paymentStatus: string;
};

export function TherapyPage() {
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [selected, setSelected] = useState<Therapist | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadInitial = async () => {
    setLoading(true);
    try {
      const [nextTherapists, myAppointments] = await Promise.all([listTherapists(), listMyAppointments()]);
      setTherapists(nextTherapists);
      setSelected(nextTherapists[0] ?? null);
      setAppointments(myAppointments);
      setError(null);
    } catch {
      setError('Therapy services unavailable right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInitial();
  }, []);

  useEffect(() => {
    const loadSlots = async () => {
      if (!selected) {
        setSlots([]);
        return;
      }
      try {
        const nextSlots = await listTherapistSlots(selected.id);
        setSlots(nextSlots);
      } catch {
        setError('Could not load therapist slots.');
      }
    };
    void loadSlots();
  }, [selected]);

  const bookAndPay = async (slot: Slot) => {
    if (!selected) return;
    setBusy(slot.id);
    try {
      const appointment = await createAppointment({ therapistId: selected.id, slotId: slot.id });
      const intent = await createPaymentIntent(appointment.id, selected.hourlyRate);
      await confirmPayment(intent.id);
      await loadInitial();
      const refreshed = await listTherapistSlots(selected.id);
      setSlots(refreshed);
      setError(null);
    } catch {
      setError('Booking/payment failed. Try another slot.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Therapist marketplace</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Browse certified therapists, reserve a slot, and confirm a payment intent in one flow.
        </p>
      </header>

      {error ? <p className="text-sm text-amber-600">{error}</p> : null}

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="card-pad">
          <h2 className="text-lg font-semibold text-foreground">Available therapists</h2>
          {loading ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading therapists...</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {therapists.map((therapist) => (
                <li
                  key={therapist.id}
                  className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                    selected?.id === therapist.id ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                  onClick={() => setSelected(therapist)}
                >
                  <div className="flex items-center gap-2">
                    <UserRound className="h-4 w-4 text-primary" />
                    <p className="font-semibold text-foreground">{therapist.name}</p>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{therapist.specialization}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{therapist.bio}</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">INR {therapist.hourlyRate}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-pad">
          <h2 className="text-lg font-semibold text-foreground">Book a slot</h2>
          {!selected ? (
            <p className="mt-2 text-sm text-muted-foreground">Select a therapist to view slots.</p>
          ) : slots.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No open slots for this therapist.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {slots.map((slot) => (
                <li key={slot.id} className="flex items-center justify-between rounded-lg border border-border p-2.5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{new Date(slot.startAt).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">50-minute session</p>
                  </div>
                  <button
                    type="button"
                    className="btn-primary px-3 py-1.5 text-xs"
                    disabled={busy === slot.id}
                    onClick={() => void bookAndPay(slot)}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    {busy === slot.id ? 'Processing...' : 'Book & pay'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card-pad">
        <h2 className="text-lg font-semibold text-foreground">My appointments</h2>
        {appointments.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No appointments yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {appointments.map((appt) => (
              <li key={appt.id} className="rounded-lg border border-border p-3">
                <p className="text-sm font-semibold text-foreground">{appt.therapist.name}</p>
                <p className="text-xs text-muted-foreground">{appt.therapist.specialization}</p>
                <p className="mt-1 text-sm text-muted-foreground">{new Date(appt.slot.startAt).toLocaleString()}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Status: {appt.status} · Payment: {appt.paymentStatus}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

