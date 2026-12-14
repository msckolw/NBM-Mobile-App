import axios from 'axios';
import {ENV} from '../../../config/env';

const paymentClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default paymentClient;