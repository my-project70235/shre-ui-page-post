import React from 'react';
import { useQuery } from '@apollo/client';
import { GET_USER_NOTIFICATIONS_SAFE } from '../../graphql/mutations';
import { GetTokenFromCookie } from '../getToken/GetToken';

const NotificationDebug = () => {
  const user = GetTokenFromCookie();
  
  const { data, loading, error } = useQuery(GET_USER_NOTIFICATIONS_SAFE, {
    variables: { userId: user?.id },
    skip: !user?.id,
    errorPolicy: 'all',
    fetchPolicy: 'network-only'
  });

  console.log('DEBUG - User:', user);
  console.log('DEBUG - Data:', data);
  console.log('DEBUG - Loading:', loading);
  console.log('DEBUG - Error:', error);

  if (loading) return <div>Loading notifications...</div>;
  if (error) return <div>Error: {error.message}</div>;

  const notifications = data?.getUserNotifications || [];

  return (
    <div className="p-4 bg-gray-100 rounded">
      <h3 className="font-bold mb-2">Notification Debug Info</h3>
      <p>User ID: {user?.id}</p>
      <p>Notifications Count: {notifications.length}</p>
      <div className="mt-2">
        <h4 className="font-semibold">Raw Notifications:</h4>
        <pre className="text-xs bg-white p-2 rounded overflow-auto max-h-40">
          {JSON.stringify(notifications, null, 2)}
        </pre>
      </div>
    </div>
  );
};

export default NotificationDebug;