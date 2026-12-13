import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './lib/auth';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard/Dashboard';
import { AIGenerator } from './pages/AIGenerator/AIGenerator';
import { SmartContracts } from './pages/SmartContracts/SmartContracts';
import { CustodyTracking } from './pages/Custody/CustodyTracking';
import { AuditPanel } from './pages/Audit/AuditPanel';
import { SecurityAlerts } from './pages/Alerts/SecurityAlerts';
import { SystemHealth } from './pages/Health/SystemHealth';

const guarded = (el: React.ReactNode) => <RequireAuth>{el}</RequireAuth>;

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={guarded(<Dashboard />)} />
          <Route path="/ai-generator" element={guarded(<AIGenerator />)} />
          <Route path="/contracts" element={guarded(<SmartContracts />)} />
          <Route path="/custody" element={guarded(<CustodyTracking />)} />
          <Route path="/audit" element={guarded(<AuditPanel />)} />
          <Route path="/alerts" element={guarded(<SecurityAlerts />)} />
          <Route path="/health" element={guarded(<SystemHealth />)} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
