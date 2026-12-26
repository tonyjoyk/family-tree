import { Redirect } from 'expo-router';

/** Any other address goes to Start (which reopens the remembered tree). */
export default function NotFound() {
  return <Redirect href="/" />;
}
