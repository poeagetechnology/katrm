import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/base.css';
import './styles/stage.css';
import './styles/pages.css';
import App from './App';
import { BrowserRouter } from 'react-router-dom';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <BrowserRouter>
  
    <App />
  
  </BrowserRouter>
);
