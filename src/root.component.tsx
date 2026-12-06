import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Dashboard from './dashboard/home-dashboard.component';

const Root: React.FC = () => {
  return (
    <main className="omrs-main-content">
      <BrowserRouter basename={window.spaBase}>
        <Routes>
          <Route path="/stock-management/:dashboard?/*" element={<Dashboard />} />
          <Route path="/stock-management/configuration/:dashboard?/*" element={<Dashboard configuration />} />
        </Routes>
      </BrowserRouter>
    </main>
  );
};

export default Root;
