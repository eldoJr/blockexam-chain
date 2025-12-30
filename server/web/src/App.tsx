import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard/Dashboard';
import { ExamCreation } from './pages/ExamCreation';
import { CustodyTracking } from './pages/CustodyTracking';
import { AlertsCenter } from './pages/AlertsCenter';
import { AuditPanel } from './pages/AuditPanel';
import { SystemHealth } from './pages/SystemHealth';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/home" element={<Dashboard />} />
        <Route path="/exam-creation" element={<ExamCreation />} />
        <Route path="/custody-tracking" element={<CustodyTracking />} />
        <Route path="/alerts-center" element={<AlertsCenter />} />
        <Route path="/audit-panel" element={<AuditPanel />} />
        <Route path="/system-health" element={<SystemHealth />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;