import asyncio
import websockets
import serial
import json
import time

COM_PORT = "COM5"
BAUD_RATE = 115200

clients = set()
ser = None

def connect_arduino():
    global ser

    while True:
        try:
            ser = serial.Serial(COM_PORT, BAUD_RATE, timeout=0.05)
            time.sleep(2)
            ser.reset_input_buffer()
            print(f"Arduino connected on {COM_PORT}")
            return
        except Exception as e:
            print("Arduino not connected:", e)
            time.sleep(2)

async def handler(websocket):
    clients.add(websocket)
    print("Dashboard connected")

    try:
        await websocket.wait_closed()
    finally:
        clients.discard(websocket)
        print("Dashboard disconnected")

async def send_data():
    global ser

    last_distance = None

    while True:
        try:
            if ser is None or not ser.is_open:
                connect_arduino()

            latest_data = None

            while ser.in_waiting > 0:
                latest_data = ser.readline().decode(errors="ignore").strip()

            if latest_data is not None and latest_data != "":
                try:
                    distance = float(latest_data)
                except ValueError:
                    await asyncio.sleep(0.01)
                    continue

                if distance != last_distance:
                    message = json.dumps({
                        "distance": distance
                    })

                    for client in clients.copy():
                        try:
                            await client.send(message)
                        except:
                            clients.discard(client)

                    if distance > 0:
                        print("Hand detected:", distance)
                    else:
                        print("Idle")

                    last_distance = distance

        except Exception as e:
            print("Error:", e)
            try:
                if ser:
                    ser.close()
            except:
                pass
            ser = None

        await asyncio.sleep(0.01)

async def main():
    connect_arduino()

    print("Server running on ws://127.0.0.1:6789")

    async with websockets.serve(handler, "127.0.0.1", 6789):
        await send_data()

asyncio.run(main())