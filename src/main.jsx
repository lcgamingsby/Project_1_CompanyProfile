import React from 'react';
import ReactDOM from 'react-dom/client';
import { initBrowserSecurityPolicies } from './lib/securityUtils';
import App from './App';
import './index.css';

initBrowserSecurityPolicies();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
