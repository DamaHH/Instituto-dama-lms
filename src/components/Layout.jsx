import React from 'react';
import { Outlet } from 'react-router-dom';
import Topbar from './Topbar';
import './Layout.css';

const Layout = () => {
  return (
    <div className="layout-container">
      <Topbar />
      <div className="main-content">
        <main className="page-container animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
