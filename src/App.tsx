import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout.tsx'
import { AppStateProvider } from './context/AppState.tsx'
import { CashPayPage } from './pages/CashPay.tsx'
import { HomePage } from './pages/Home.tsx'
import { JobDetailPage } from './pages/JobDetail.tsx'
import { ReceiptCapturePage } from './pages/ReceiptCapture.tsx'
import { SettingsPage } from './pages/Settings.tsx'
import { TaxExportPage } from './pages/TaxExport.tsx'

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/jobs/:id" element={<JobDetailPage />} />
            <Route path="/receipt" element={<ReceiptCapturePage />} />
            <Route path="/cash" element={<CashPayPage />} />
            <Route path="/tax" element={<TaxExportPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  )
}
