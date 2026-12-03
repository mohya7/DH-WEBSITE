export interface GateOptions {
  /** The port to listen on; 0 for any free port. */
  listenPort: number;
  /** The port to forward to. */
  targetPort: number;
  /** "off" forwards every address; otherwise only these client addresses are forwarded. */
  allow: "off" | readonly string[];
  /** Must be 127.0.0.1 (the default); anything else rejects before listening. */
  listenHost?: string;
  /** Must be 127.0.0.1 (the default); anything else rejects before listening. */
  targetHost?: string;
}

export interface Gate {
  /** The port the gate is bound to. */
  port: number;
  /** Stops listening and closes every connection the gate holds. */
  close(): Promise<void>;
}

/** A TCP pass-through on loopback that drops a connection from an unlisted address before reading or writing a byte. A stand-in for IIS ipSecurity or a security group, not either of them. */
export declare function startGate(options: GateOptions): Promise<Gate>;
