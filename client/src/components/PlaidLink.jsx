import React, { useState, useCallback, useEffect } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import axios from 'axios';

const PlaidLinkComponent = ({ onSuccess, onExit }) => {
  const [linkToken, setLinkToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLinkToken = async () => {
      try {
        const token = localStorage.getItem('authToken');
        const response = await axios.post(
          `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/banks/link-token`,
          {},
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        
        setLinkToken(response.data.link_token);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching link token:', error);
        setLoading(false);
        onExit?.();
      }
    };

    fetchLinkToken();
  }, [onExit]);

  const handleOnSuccess = useCallback(
    (public_token, metadata) => {
      onSuccess?.(public_token, metadata);
    },
    [onSuccess]
  );

  const handleOnExit = useCallback(
    (err, metadata) => {
      onExit?.(err, metadata);
    },
    [onExit]
  );

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: handleOnSuccess,
    onExit: handleOnExit,
  });

  useEffect(() => {
    if (ready && linkToken) {
      open();
    }
  }, [ready, linkToken, open]);

  if (loading) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-600">Connecting to bank...</p>
      </div>
    );
  }

  return null;
};

export default PlaidLinkComponent;
