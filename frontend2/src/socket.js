import { io } from "socket.io-client";

const socket = io("http://localhost:3000", {
  autoConnect: false,       // means u wont connect to ws until u call socket.connect()
});

export default socket;