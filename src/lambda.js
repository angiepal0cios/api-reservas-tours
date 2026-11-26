// Punto de entrada en AWS Lambda.
// serverless-http traduce el evento de API Gateway a una petición normal de Express, y la respuesta de vuelta.
// La misma app de app.js corre en tu computadora (server.js) y en Lambda (este archivo).
import serverless from 'serverless-http';
import { createApp } from './app.js';

export const handler = serverless(createApp());
