import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { io } from 'socket.io-client';
import 'leaflet/dist/leaflet.css';

import { config } from '../utils/config';

// Fix default marker icons (broken in most bundlers)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Fix for React 18/19 Strict Mode & HMR: "Map container is already initialized"
const originalInitContainer = L.Map.prototype._initContainer;
L.Map.prototype._initContainer = function (id) {
    const container = typeof id === 'string' ? document.getElementById(id) : id;
    if (container && container._leaflet_id) {
        container._leaflet_id = null;
    }
    originalInitContainer.call(this, id);
};

const generateAvatarIcon = (seed) => {
    const avatarUrl = `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
    return L.divIcon({
        className: 'custom-avatar-icon',
        html: `
      <div style="
        width: 40px; 
        height: 40px; 
        border-radius: 50%; 
        border: 2px solid white; 
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        background-color: white;
        background-image: url('${avatarUrl}');
        background-size: cover;
        position: relative;
        transform: translate(-50%, -50%);
      ">
      </div>
    `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
    });
};

function MapController({ center, onDone }) {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.flyTo(center, 11, { animate: true });
            onDone();
        }
    }, [center, map, onDone]);
    return null;
}

export function MapView() {
    const [socket, setSocket] = useState(null);
    const [myLocation, setMyLocation] = useState(null);
    const [users, setUsers] = useState({});
    const [username, setUsername] = useState('');
    const [hasCentered, setHasCentered] = useState(false);

    useEffect(() => {
        const storedUser = localStorage.getItem('aura_user');
        if (storedUser) {
            try {
                const user = JSON.parse(storedUser);
                setUsername(user.name || user.email || user.sub || `User_${Math.floor(Math.random() * 1000)}`);
            } catch (e) {
                console.error("Failed to parse aura_user", e);
                setUsername(`User_${Math.floor(Math.random() * 1000)}`);
            }
        } else {
            // Fallback if token exists but user info didn't sync
            setUsername(`User_${Math.floor(Math.random() * 1000)}`);
        }
    }, []);

    useEffect(() => {
        if (!username) return;
        const apiUrl = config.API_URL || 'http://localhost:5000';
        const token = localStorage.getItem('aura_token');

        const newSocket = io(apiUrl, {
            auth: { token }
        });

        setSocket(newSocket);
        newSocket.on('server:location:update', (data) => {
            // Backend sends latitude/longitude, MapView expects lat/lng for consistency or uses them directly
            setUsers(prev => ({
                ...prev,
                [data.id]: {
                    ...data,
                    lat: data.latitude,
                    lng: data.longitude
                }
            }));
        });
        newSocket.on('user_disconnected', (data) => {
            setUsers(prev => {
                const newUsers = { ...prev };
                delete newUsers[data.id];
                return newUsers;
            });
        });

        newSocket.on("connect_error", (err) => {
            console.error("Socket Auth Error:", err.message);
            if (err.message.includes("Authentication error")) {
                localStorage.removeItem('aura_token');
                window.location.reload();
            }
        });

        return () => { newSocket.disconnect(); };
    }, [username]);

    const [locationError, setLocationError] = useState(null);

    const requestLocation = () => {
        if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    setMyLocation([latitude, longitude]);
                    setLocationError(null);

                    // Only emit if socket and username are ready
                    if (socket && username) {
                        socket.emit('location_update', { username, lat: latitude, lng: longitude });
                    }
                },
                (err) => {
                    console.error("Location error:", err);
                    setLocationError(err.message);
                },
                { enableHighAccuracy: true }
            );
        } else {
            setLocationError("Geolocation is not supported by your browser");
        }
    };

    useEffect(() => {
        // Request location immediately even if socket isn't ready
        requestLocation();

        let watchId;
        if ('geolocation' in navigator) {
            watchId = navigator.geolocation.watchPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    setMyLocation([latitude, longitude]);

                    // Only emit if socket and username are ready
                    if (socket?.connected && username) {
                        socket.emit('location_update', { username, lat: latitude, lng: longitude });
                    }
                },
                null,
                { enableHighAccuracy: true }
            );
        }

        // Periodic update every 10 seconds as requested
        const intervalId = setInterval(() => {
            if (!socket?.connected) return; // Wait for socket connection

            navigator.geolocation.getCurrentPosition((position) => {
                const { latitude, longitude } = position.coords;
                socket.emit('location_update', { username, lat: latitude, lng: longitude });
            }, (err) => {
                console.error("Periodic location error:", err);
                if (err.code === 1) { // PERMISSION_DENIED
                    clearInterval(intervalId);
                }
            });
        }, 10000);

        // Handle socket errors to clear interval if unauthorized
        if (socket) {
            socket.on("connect_error", (err) => {
                if (err.message.includes("Authentication error") || err.message.includes("Unauthorized")) {
                    console.log("Clearing location interval due to auth error");
                    clearInterval(intervalId);
                }
            });
        }

        return () => {
            if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
            clearInterval(intervalId);
        };
    }, [socket, username]);

    const defaultCenter = [20, 0];

    return (
        <div className="relative">
            <MapContainer
                center={defaultCenter}
                zoom={2}
                scrollWheelZoom={true}
                style={{ height: '100vh', width: '100vw' }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {myLocation && !hasCentered && (
                    <MapController center={myLocation} onDone={() => setHasCentered(true)} />
                )}

                {myLocation && username && (
                    <Marker position={myLocation} icon={generateAvatarIcon(socket?.id || username)}>
                        <Popup>
                            <strong>You</strong> ({username})
                        </Popup>
                    </Marker>
                )}

                {Object.values(users).map(user => (
                    <Marker
                        key={user.id}
                        position={[user.lat, user.lng]}
                        icon={generateAvatarIcon(user.id)}
                    >
                        <Popup>
                            <strong>{user.username}</strong>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>

            {/* UI Overlay */}
            <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">

                {locationError && (
                    <div className="bg-red-500/90 backdrop-blur-md text-white px-4 py-3 rounded-xl shadow-lg text-xs max-w-[200px] animate-in slide-in-from-right duration-300">
                        <p className="font-bold mb-1">Location Error</p>
                        <p className="opacity-90">{locationError}</p>
                        <p className="mt-2 text-[10px] opacity-75">Please enable location permissions in your browser.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default MapView;
