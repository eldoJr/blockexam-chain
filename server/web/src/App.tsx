import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard/Dashboard';
import { AIGenerator } from './pages/AIGenerator/AIGenerator';
import { SmartContracts } from './pages/SmartContracts/SmartContracts';
import { CustodyTracking } from './pages/Custody/CustodyTracking';
import { AuditPanel } from './pages/Audit/AuditPanel';
import { SecurityAlerts } from './pages/Alerts/SecurityAlerts';
import { SystemHealth } from './pages/Health/SystemHealth';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/ai-generator" element={<AIGenerator />} />
        <Route path="/contracts" element={<SmartContracts />} />
        <Route path="/custody" element={<CustodyTracking />} />
        <Route path="/audit" element={<AuditPanel />} />
        <Route path="/alerts" element={<SecurityAlerts />} />
        <Route path="/health" element={<SystemHealth />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
