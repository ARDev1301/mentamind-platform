import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AdminPage } from '@/pages/AdminPage';
import { CompanionPage } from '@/pages/CompanionPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { HomePage } from '@/pages/HomePage';
import { InstitutionalPage } from '@/pages/InstitutionalPage';
import { MindfulPage } from '@/pages/MindfulPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ParentPage } from '@/pages/ParentPage';
import { PricingPage } from '@/pages/PricingPage';
import { ResourcesPage } from '@/pages/ResourcesPage';
import { SafeSpacePage } from '@/pages/SafeSpacePage';
import { ScreeningPage } from '@/pages/ScreeningPage';
import { TherapyPage } from '@/pages/TherapyPage';
import { VoiceTherapistPage } from '@/pages/VoiceTherapistPage';
import { LoginPage } from '@/pages/LoginPage';
import { WelcomePage } from '@/pages/WelcomePage';
import { RequireRole } from '@/routes/RequireRole';
import { RequireConsent } from '@/routes/RequireConsent';
import { RequireSession } from '@/routes/RequireSession';

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          <Route path="/welcome" element={<WelcomePage />} />
          <Route element={<RequireConsent />}>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireSession />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/safe-space" element={<SafeSpacePage />} />
                <Route path="/companion" element={<CompanionPage />} />
                <Route path="/voice-therapist" element={<VoiceTherapistPage />} />
                <Route path="/therapy" element={<TherapyPage />} />
                <Route path="/screening" element={<ScreeningPage />} />
                <Route path="/mindful" element={<MindfulPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route element={<RequireRole allow={['ADMIN']} />}>
                  <Route path="/admin" element={<AdminPage />} />
                </Route>
                <Route element={<RequireRole allow={['ADMIN', 'INSTITUTIONAL']} />}>
                  <Route path="/institutional" element={<InstitutionalPage />} />
                </Route>
                <Route element={<RequireRole allow={['ADMIN', 'PARENT']} />}>
                  <Route path="/parent" element={<ParentPage />} />
                </Route>
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/resources" element={<ResourcesPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
