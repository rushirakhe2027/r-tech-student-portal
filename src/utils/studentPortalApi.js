import axios from 'axios';
import { API_BASE_URL } from '../constants/company';

export const STUDENT_TOKEN_STORAGE_KEY = 'rtech_student_portal_token';

export const getStoredStudentToken = () => {
  try {
    return localStorage.getItem(STUDENT_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export const setStoredStudentToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(STUDENT_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(STUDENT_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

export const requestRegistrationOtp = async (payload) => {
  const res = await axios.post(`${API_BASE_URL}/intake/request-otp`, payload);
  return res.data;
};

export const submitStudentRegistration = async (payload) => {
  const res = await axios.post(`${API_BASE_URL}/intake/submit`, payload);
  return res.data;
};

export const requestStudentOtp = async ({ email, phone }) => {
  const res = await axios.post(`${API_BASE_URL}/student-portal/auth/request-otp`, {
    email,
    phone,
  });
  return res.data;
};

export const verifyStudentOtp = async ({ email, phone, otp }) => {
  const res = await axios.post(`${API_BASE_URL}/student-portal/auth/verify-otp`, {
    email,
    phone,
    otp,
  });
  return res.data;
};

export const fetchStudentProject = async (token) => {
  const res = await axios.get(`${API_BASE_URL}/student-portal/project`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
};

export const submitStudentInstruction = async (token, formData) => {
  const res = await axios.post(`${API_BASE_URL}/student-portal/instructions`, formData, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
};
