import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans';
import 'leaflet/dist/leaflet.css';
import './style.css';
import { appliquerTheme } from './theme';
import App from './App';

appliquerTheme();
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
