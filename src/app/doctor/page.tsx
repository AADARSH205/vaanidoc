import { redirect } from "next/navigation";
import { DoctorUnauthorizedError, requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { getRuntimeMode } from "@/lib/env";
import { toSafeConsultationRecord } from "@/lib/http/sanitize-response";
import { DoctorDashboardClient } from "@/components/doctor/DoctorDashboardClient";

export const dynamic = "force-dynamic";

export default async function DoctorDashboardPage() {
  let doctor;
  try {
    doctor = await requireAuthenticatedDoctor();
  } catch (err) {
    if (err instanceof DoctorUnauthorizedError) {
      redirect("/doctor/login");
    }
    throw err;
  }

  const repo = getIntakeRepository();
  const consultations = await repo.listConsultationsForDoctor(doctor.clinic_id, {
    status: "all",
  });

  return (
    <DoctorDashboardClient
      initialDoctor={doctor}
      initialConsultations={consultations.map(toSafeConsultationRecord)}
      isDemoMode={getRuntimeMode().isDemoMode}
    />
  );
}
