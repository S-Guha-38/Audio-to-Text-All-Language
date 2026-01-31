
export enum AppView {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  LIVE = 'LIVE',
  UPLOAD = 'UPLOAD',
  HISTORY = 'HISTORY'
}

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface TranscriptionRecord {
  id: string;
  title: string;
  content: string;
  date: string;
  type: 'live' | 'upload';
}
