import React from 'react';
interface DriverLocation {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    heading?: number;
    updatedAt?: Date;
    driverName?: string;
    driverPhone?: string;
}
interface DriverTrackingMapProps {
    orderId: string;
    driverId: string;
    initialLocation?: DriverLocation;
    onLocationUpdate?: (location: DriverLocation) => void;
    autoRefresh?: boolean;
    refreshInterval?: number;
}
export declare const DriverTrackingMap: React.FC<DriverTrackingMapProps>;
export default DriverTrackingMap;
//# sourceMappingURL=DriverTracking.d.ts.map