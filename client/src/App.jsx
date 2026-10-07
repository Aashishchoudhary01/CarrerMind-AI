import { Routes, Route } from 'react-router-dom';
import { useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import Home from './pages/Home';
import Auth from './pages/Auth';
import InterviewPage from './pages/InterviewPage';
import { setUserData } from './redux/userSlice';
import History from './pages/History';
import ReportPage from './pages/ReportPage';
import Pricing from './pages/Pricing';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import ScrollManager from './components/ScrollManager';

// eslint-disable-next-line react-refresh/only-export-components
export const serverUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:8000";

function App() {
    const dispatch = useDispatch();

    const getUser = useCallback(async () => {
        try {
            const result = await axios.get(`${serverUrl}/api/user/current-user`, { 
                withCredentials: true 
            });
            dispatch(setUserData(result.data));
        } catch {
            dispatch(setUserData(null));
        }
    }, [dispatch]);

    useEffect(() => {
        getUser();
    }, [getUser]);

    return (
    <>
    <ScrollManager />
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/interview" element={<InterviewPage />} />
      <Route path="/history" element={<History />} />
      <Route path="/report/:id" element={<ReportPage />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/resume-analyzer" element={<ResumeAnalyzer />} />
    </Routes>
    </>
  );
}

export default App;