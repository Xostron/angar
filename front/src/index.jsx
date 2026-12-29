import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import router from './providers/router';
import Socket from './providers/socket';
import Auth from './features/auth';
import AutoLogout from './features/auto_logout';
import BrowserTitle from './features/browser_title';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <>
    <Auth />
    <Socket />
    <AutoLogout />
    <RouterProvider router={router} />
    <BrowserTitle />
  </>,
);
