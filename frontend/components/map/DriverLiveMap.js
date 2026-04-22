"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DriverLiveMap = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const DriverLiveMap = ({ driverId }) => {
    const [location, setLocation] = (0, react_1.useState)(null);
    const wsRef = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        // Connect to WebSocket server
        const ws = new WebSocket('ws://localhost:3000');
        wsRef.current = ws;
        ws.onopen = () => {
            // Optionally send a message to subscribe to a specific driver
        };
        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'driverLocation' && data.driverId === driverId) {
                    setLocation(data.location);
                }
            }
            catch {
                // Ignore parse errors
            }
        };
        ws.onerror = () => { };
        ws.onclose = () => { };
        return () => {
            ws.close();
        };
    }, [driverId]);
    return ((0, jsx_runtime_1.jsx)("div", { style: { width: '100%', height: 300, background: '#e0e7ef', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }, children: location ? ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("strong", { children: "Driver Location:" }), (0, jsx_runtime_1.jsxs)("div", { children: ["Lat: ", location.latitude] }), (0, jsx_runtime_1.jsxs)("div", { children: ["Lng: ", location.longitude] })] })) : ((0, jsx_runtime_1.jsx)("span", { children: "Waiting for live location..." })) }));
};
exports.DriverLiveMap = DriverLiveMap;
//# sourceMappingURL=DriverLiveMap.js.map