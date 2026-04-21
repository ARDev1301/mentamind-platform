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

function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_URL as string | undefined;
  if (base) return `${base.replace(/\/$/, '')}${path}`;
  return path;
}

async function readJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function listTherapists(): Promise<Therapist[]> {
  const res = await fetch(apiUrl('/api/therapy/therapists'), { credentials: 'include' });
  const data = await readJsonOrThrow<{ therapists: Therapist[] }>(res);
  return data.therapists;
}

export async function listTherapistSlots(therapistId: string): Promise<Slot[]> {
  const res = await fetch(apiUrl(`/api/therapy/therapists/${therapistId}/slots`), { credentials: 'include' });
  const data = await readJsonOrThrow<{ slots: Slot[] }>(res);
  return data.slots;
}

export async function createAppointment(payload: { therapistId: string; slotId: string; notes?: string }): Promise<{ id: string }> {
  const res = await fetch(apiUrl('/api/therapy/appointments'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonOrThrow<{ appointment: { id: string } }>(res);
  return data.appointment;
}

export async function createPaymentIntent(appointmentId: string, amount: number): Promise<{ id: string; status: string }> {
  const res = await fetch(apiUrl('/api/therapy/payments/intents'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appointmentId, amount }),
  });
  const data = await readJsonOrThrow<{ paymentIntent: { id: string; status: string } }>(res);
  return data.paymentIntent;
}

export async function confirmPayment(intentId: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/therapy/payments/${intentId}/confirm`), {
    method: 'POST',
    credentials: 'include',
  });
  await readJsonOrThrow<{ ok?: boolean }>(res);
}

export async function listMyAppointments(): Promise<Appointment[]> {
  const res = await fetch(apiUrl('/api/therapy/appointments/me'), { credentials: 'include' });
  const data = await readJsonOrThrow<{ appointments: Appointment[] }>(res);
  return data.appointments;
}

