import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

interface GlobeProps {
  className?: string;
}

export default function InteractiveGlobe({ className = "" }: GlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // Animation state
    let animationId: number;
    let rotation = 0;

    // Node positions (latitude, longitude)
    const nodes = [
      { lat: 51.5074, lon: -0.1278, label: "London" },
      { lat: 40.7128, lon: -74.006, label: "New York" },
      { lat: 35.6762, lon: 139.6503, label: "Tokyo" },
      { lat: -33.8688, lon: 151.2093, label: "Sydney" },
      { lat: 48.8566, lon: 2.3522, label: "Paris" },
      { lat: 37.7749, lon: -122.4194, label: "San Francisco" },
    ];

    // Convert lat/lon to 3D coordinates
    function latLonTo3D(lat: number, lon: number, radius: number) {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);

      return {
        x: radius * Math.sin(phi) * Math.cos(theta),
        y: radius * Math.cos(phi),
        z: radius * Math.sin(phi) * Math.sin(theta),
      };
    }

    // Project 3D to 2D
    function project3D(x: number, y: number, z: number, centerX: number, centerY: number, scale: number) {
      const perspective = 1000;
      const scale2D = perspective / (perspective + z);

      return {
        x: centerX + x * scale2D * scale,
        y: centerY + y * scale2D * scale,
        z: z,
        scale: scale2D,
      };
    }

    // Draw globe
    function draw() {
      if (!ctx || !canvas) return;

      // Clear canvas
      ctx.fillStyle = "rgba(18, 18, 24, 0.1)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const globeRadius = Math.min(canvas.width, canvas.height) * 0.25;
      const scale = 2;

      // Draw globe sphere
      ctx.strokeStyle = "rgba(0, 217, 255, 0.1)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(centerX, centerY, globeRadius * scale, 0, Math.PI * 2);
      ctx.stroke();

      // Draw latitude lines
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.strokeStyle = "rgba(0, 217, 255, 0.05)";
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let lon = -180; lon <= 180; lon += 10) {
          const pos = latLonTo3D(lat, lon, globeRadius);
          const rotatedX = pos.x * Math.cos(rotation) - pos.z * Math.sin(rotation);
          const rotatedZ = pos.x * Math.sin(rotation) + pos.z * Math.cos(rotation);
          const projected = project3D(rotatedX, pos.y, rotatedZ, centerX, centerY, scale);

          if (lon === -180) {
            ctx.moveTo(projected.x, projected.y);
          } else {
            ctx.lineTo(projected.x, projected.y);
          }
        }
        ctx.stroke();
      }

      // Draw longitude lines
      for (let lon = -180; lon <= 180; lon += 30) {
        ctx.strokeStyle = "rgba(0, 217, 255, 0.05)";
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let lat = -90; lat <= 90; lat += 10) {
          const pos = latLonTo3D(lat, lon, globeRadius);
          const rotatedX = pos.x * Math.cos(rotation) - pos.z * Math.sin(rotation);
          const rotatedZ = pos.x * Math.sin(rotation) + pos.z * Math.cos(rotation);
          const projected = project3D(rotatedX, pos.y, rotatedZ, centerX, centerY, scale);

          if (lat === -90) {
            ctx.moveTo(projected.x, projected.y);
          } else {
            ctx.lineTo(projected.x, projected.y);
          }
        }
        ctx.stroke();
      }

      // Draw nodes and connections
      const projectedNodes = nodes.map((node) => {
        const pos = latLonTo3D(node.lat, node.lon, globeRadius);
        const rotatedX = pos.x * Math.cos(rotation) - pos.z * Math.sin(rotation);
        const rotatedZ = pos.x * Math.sin(rotation) + pos.z * Math.cos(rotation);
        const projected = project3D(rotatedX, pos.y, rotatedZ, centerX, centerY, scale);
        return { ...projected, label: node.label };
      });

      // Draw connections between nodes
      for (let i = 0; i < projectedNodes.length; i++) {
        for (let j = i + 1; j < projectedNodes.length; j++) {
          const node1 = projectedNodes[i];
          const node2 = projectedNodes[j];

          // Only draw connections for nodes on front of globe
          if (node1.z > 0 && node2.z > 0) {
            const distance = Math.sqrt(
              Math.pow(node2.x - node1.x, 2) + Math.pow(node2.y - node1.y, 2)
            );
            const maxDistance = Math.min(canvas!.width, canvas!.height) * 0.4;

            if (distance < maxDistance) {
              const opacity = Math.max(0.1, 1 - distance / maxDistance);
              ctx.strokeStyle = `rgba(0, 217, 255, ${opacity * 0.3})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(node1.x, node1.y);
              ctx.lineTo(node2.x, node2.y);
              ctx.stroke();
            }
          }
        }
      }

      // Draw nodes
      projectedNodes.forEach((node) => {
        if (node.z > 0) {
          const size = 4 * node.scale;
          ctx.fillStyle = `rgba(0, 217, 255, ${0.5 + 0.5 * node.scale})`;
          ctx.beginPath();
          ctx.arc(node.x, node.y, size, 0, Math.PI * 2);
          ctx.fill();

          // Glow effect
          ctx.strokeStyle = `rgba(0, 217, 255, ${0.3 * node.scale})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(node.x, node.y, size + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      // Update rotation
      rotation += 0.0005;

      animationId = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className={`relative ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full rounded-lg"
        style={{ background: "radial-gradient(circle, rgba(0,217,255,0.05) 0%, rgba(18,18,24,0) 70%)" }}
      />
    </motion.div>
  );
}
