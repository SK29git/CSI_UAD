import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { CustomerProvider } from './context/CustomerContext';
import HomePage from './pages/HomePage';
import ComplaintsDashboardPage from './pages/ComplaintsDashboardPage';
import ServiceBookingPage from './pages/ServiceBookingPage';
import FeedbackPage from './pages/FeedbackPage';
import SalesPage from './pages/SalesPage';
import IMEITrackerPage from './pages/IMEITrackerPage';
import EventHistoryPage from './pages/EventHistoryPage';
import MobileServiceBookingPage from './pages/MobileServiceBookingPage';

export default function App() {
  return (
    <CustomerProvider>
      <Router>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/complaints" element={<ComplaintsDashboardPage />} />
          <Route path="/mobile-view" element={<MobileServiceBookingPage initialTab="sales" />} />
          <Route path="/mobile-view/sales" element={<MobileServiceBookingPage initialTab="sales" />} />
          <Route path="/mobile-view/service" element={<MobileServiceBookingPage initialTab="service" />} />
          <Route path="/mobile-view/feedback" element={<MobileServiceBookingPage initialTab="feedback" />} />
          <Route path="/mobile-view/survey" element={<MobileServiceBookingPage initialTab="feedback" />} />
          <Route path="/mobile-view/locations" element={<MobileServiceBookingPage initialTab="locations" />} />
          <Route path="/service" element={<ServiceBookingPage />} />
          <Route path="/service-booking" element={<ServiceBookingPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/tracker" element={<IMEITrackerPage />} />
          <Route path="/event-history" element={<EventHistoryPage />} />
          <Route path="/events" element={<EventHistoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </CustomerProvider>
  );
}
