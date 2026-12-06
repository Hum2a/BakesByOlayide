import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../../firebase/firebase';
import { collection, getDocs, doc, getDoc, getCountFromServer, query, where } from 'firebase/firestore';
import { FaUsers, FaShoppingCart, FaBirthdayCake, FaChartLine, FaCog, FaSignOutAlt, FaHome, FaPalette, FaEnvelope, FaTag, FaComments, FaBullhorn, FaCalendarAlt, FaCode, FaPaperPlane } from 'react-icons/fa';
import CakeManagement from '../widgets/admin/CakeManagement';
import CakeDesigner from '../widgets/admin/CakeDesigner';
import OrderManagement from '../widgets/admin/OrderManagement';
import UserManagement from '../widgets/admin/UserManagement';
import Enquiries from '../widgets/admin/Enquiries';
import DiscountManagement from '../widgets/admin/DiscountManagement';
import ReviewManagement from '../widgets/admin/ReviewManagement';
import NewsletterManagement from '../widgets/admin/NewsletterManagement';
import AnnouncementManager from '../widgets/admin/AnnouncementManager';
import BlockedDatesManager from '../widgets/admin/BlockedDatesManager';
import PageTitle from '../common/PageTitle';
import DeveloperSettings from '../widgets/admin/DeveloperSettings';
import OutboxManagement from '../widgets/admin/OutboxManagement';
import { hasStaffAccess } from '../../utils/staffAccess';
import '../styles/Admin.css';
import packageMetadata from '../../../package.json';

const AdminTestEmail = lazy(() => import('../widgets/admin/AdminTestEmail'));

const Admin = () => {
  const navigate = useNavigate();
  const appVersion = packageMetadata.version || 'unknown';
  const [activeTab, setActiveTab] = useState('dashboard');
  const [cakes, setCakes] = useState([]);
  const [stats, setStats] = useState({ users: 0, activeUsers: 0, orders: 0, cakes: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = async () => {
    const [usersCount, activeCount, ordersCount, cakesCount] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(query(collection(db, 'users'), where('isActive', '==', true))),
      getCountFromServer(collection(db, 'orders')),
      getCountFromServer(collection(db, 'cakes')),
    ]);
    setStats({
      users: usersCount.data().count,
      activeUsers: activeCount.data().count,
      orders: ordersCount.data().count,
      cakes: cakesCount.data().count,
    });
  };

  const loadCakes = async () => {
    const cakesSnapshot = await getDocs(collection(db, 'cakes'));
    setCakes(cakesSnapshot.docs.map((cakeDoc) => ({ id: cakeDoc.id, ...cakeDoc.data() })));
  };

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (cancelled) return;
      try {
        if (!user) {
          navigate('/');
          return;
        }

        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (!userDoc.exists() || !hasStaffAccess(userDoc.data())) {
          navigate('/');
          return;
        }

        await loadStats();
        if (!cancelled) setLoading(false);
      } catch (statusError) {
        console.error('Error checking admin status:', statusError);
        if (!cancelled) {
          setError('Failed to verify admin status');
          setLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [navigate]);

  useEffect(() => {
    if (activeTab !== 'cakes') return undefined;
    let cancelled = false;
    loadCakes().catch((cakesError) => {
      console.error('Error fetching cakes:', cakesError);
      if (!cancelled) setError('Failed to load cakes');
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="loading-spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-error">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <PageTitle title="Admin Dashboard" />
      <div className="admin-sidebar">
        <div className="admin-header">
          <h2>Admin Dashboard</h2>
        </div>
        <nav className="admin-nav">
          <button
            className="nav-item home-btn"
            onClick={() => navigate('/')}
          >
            <FaHome /> Back to Site
          </button>
          <button
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <FaChartLine /> Dashboard
          </button>
          <button
            className={`nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <FaUsers /> Users
          </button>
          <button
            className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <FaShoppingCart /> Orders
          </button>
          <button
            className={`nav-item ${activeTab === 'cakes' ? 'active' : ''}`}
            onClick={() => setActiveTab('cakes')}
          >
            <FaBirthdayCake /> Cakes
          </button>
          <button
            className={`nav-item ${activeTab === 'enquiries' ? 'active' : ''}`}
            onClick={() => setActiveTab('enquiries')}
          >
            <FaEnvelope /> Enquiries
          </button>
          <button
            className={`nav-item ${activeTab === 'discounts' ? 'active' : ''}`}
            onClick={() => setActiveTab('discounts')}
          >
            <FaTag /> Discounts
          </button>
          <button
            className={`nav-item ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            <FaComments /> Reviews
          </button>
          <button
            className={`nav-item ${activeTab === 'announcements' ? 'active' : ''}`}
            onClick={() => setActiveTab('announcements')}
          >
            <FaBullhorn /> Announcements
          </button>
          <button
            className={`nav-item ${activeTab === 'blocked-dates' ? 'active' : ''}`}
            onClick={() => setActiveTab('blocked-dates')}
          >
            <FaCalendarAlt /> Blocked Dates
          </button>
          <button
            className={`nav-item ${activeTab === 'designer' ? 'active' : ''}`}
            onClick={() => setActiveTab('designer')}
          >
            <FaPalette /> Cake Designer
          </button>
          <button
            className={`nav-item ${activeTab === 'newsletter' ? 'active' : ''}`}
            onClick={() => setActiveTab('newsletter')}
          >
            <FaEnvelope /> Newsletter
          </button>
          <button
            className={`nav-item ${activeTab === 'outbox' ? 'active' : ''}`}
            onClick={() => setActiveTab('outbox')}
          >
            <FaPaperPlane /> Outbox
          </button>
          <button
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <FaCog /> Settings
          </button>
          <button
            className={`nav-item ${activeTab === 'developer' ? 'active' : ''}`}
            onClick={() => setActiveTab('developer')}
          >
            <FaCode /> Developer settings
          </button>
          <button
            className={`nav-item ${activeTab === 'test-email' ? 'active' : ''}`}
            onClick={() => setActiveTab('test-email')}
          >
            <FaEnvelope /> Test emails
          </button>
        </nav>
        <button className="sign-out-btn" onClick={handleSignOut}>
          <FaSignOutAlt /> Sign Out
        </button>
        <p className="admin-version">Version {appVersion}</p>
      </div>

      <div className="admin-content">
        {activeTab === 'dashboard' && (
          <div className="dashboard-overview">
            <h2>Overview</h2>
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Users</h3>
                <p>{stats.users}</p>
              </div>
              <div className="stat-card">
                <h3>Total Orders</h3>
                <p>{stats.orders}</p>
              </div>
              <div className="stat-card">
                <h3>Total Cakes</h3>
                <p>{stats.cakes}</p>
              </div>
              <div className="stat-card">
                <h3>Active Users</h3>
                <p>{stats.activeUsers}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && <UserManagement />}

        {activeTab === 'orders' && <OrderManagement />}

        {activeTab === 'cakes' && (
          <CakeManagement
            cakes={cakes}
            onUpdate={() => {
              loadCakes().catch((cakesError) => console.error(cakesError));
              loadStats().catch((statsError) => console.error(statsError));
            }}
          />
        )}

        {activeTab === 'enquiries' && <Enquiries />}

        {activeTab === 'discounts' && <DiscountManagement />}

        {activeTab === 'reviews' && <ReviewManagement />}

        {activeTab === 'announcements' && <AnnouncementManager />}

        {activeTab === 'blocked-dates' && <BlockedDatesManager />}

        {activeTab === 'designer' && (
          <CakeDesigner />
        )}

        {activeTab === 'newsletter' && <NewsletterManagement />}

        {activeTab === 'outbox' && <OutboxManagement />}

        {activeTab === 'settings' && (
          <div className="settings-section">
            <h2>Admin Settings</h2>
            <div className="settings-grid">
              <div className="setting-card">
                <h3>System Settings</h3>
                <p>Configure system-wide settings and preferences</p>
                <button className="settings-btn">Configure</button>
              </div>
              <div className="setting-card">
                <h3>Email Templates</h3>
                <p>Manage email templates and notifications</p>
                <button className="settings-btn">Manage</button>
              </div>
              <div className="setting-card">
                <h3>Backup & Restore</h3>
                <p>Backup and restore system data</p>
                <button className="settings-btn">Backup</button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'developer' && <DeveloperSettings />}

        {activeTab === 'test-email' && (
          <Suspense
            fallback={<div className="admin-test-email-suspense-fallback">Loading test email tools…</div>}
          >
            <AdminTestEmail />
          </Suspense>
        )}
      </div>
    </div>
  );
};

export default Admin;
