import axios from 'axios';
import {devLog, redactSensitive} from '../utils/devLog';
import {initializeNetworkMonitoring} from '../services/network/networkInfo';
import {tokenService} from '../services/auth/tokenService';
import {ENV} from '../config/env';

const baseURL = ENV.API_BASE_URL;
const timeOut = 10000;

const api = axios.create({
    baseURL,
    timeout: timeOut,
    withCredentials: true,
  });

  api.interceptors.request.use(async config => {
    const network = await initializeNetworkMonitoring();

    if (
      !network.isConnected ||
      network.isInternetReachable === false
    ) {
      const error = new Error('You are not connected to the internet.');
      error.name = 'NETWORK_UNAVAILABLE';
      throw error;
    }
  
  
    const token = tokenService.getAccessToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  
    const safeHeaders = redactSensitive({...config.headers});
    const safeData = redactSensitive(config.data);
  
    devLog('========== API REQUEST ==========');
    devLog('method:', config.method?.toUpperCase());
    devLog('url:', `${config.baseURL}${config.url}`);
    devLog('headers:', safeHeaders);
    devLog('body:', safeData);
    devLog('=================================');
  
    return config;
  });

  const sleep = (ms: number) =>
    new Promise<void>(resolve => setTimeout(() => resolve(), ms));
const MAX_RETRIES = 2;

api.interceptors.response.use(
  response => response,
  async error => {
    const config = error?.config as any;
    const status = error?.response?.status;

    const retryable =
      config &&
      config.method === 'get' &&
      error?.name !== 'NETWORK_UNAVAILABLE' &&
      (!error.response || [502, 503, 504].includes(status));

    if (retryable) {
      config.__retryCount = (config.__retryCount ?? 0) + 1;
      if (config.__retryCount <= MAX_RETRIES) {
        await sleep(1000 * 2 ** (config.__retryCount - 1)); // 1s, 2s
        return api(config);
      }
    }

    devLog('========== API ERROR ==========');
    devLog('message:', error?.message);
    devLog('code:', error?.code);
    devLog('url:', error?.config?.url);
    devLog('baseURL:', error?.config?.baseURL);
    devLog('method:', error?.config?.method);
    devLog('timeout:', error?.config?.timeout);
    devLog('status:', error?.response?.status);
    devLog('response:', error?.response?.data);
    devLog('request:', error?.request);
    devLog('================================');
    return Promise.reject(error);
  },
);



export default api;