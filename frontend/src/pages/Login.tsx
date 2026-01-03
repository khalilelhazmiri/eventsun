import {useState} from "react";
import * as React from "react";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const response = await fetch(import.meta.env.VITE_API_URL + "/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({email, password})
            });

            if (!response.ok) {
                throw new Error("Failed to log in");
            }

            const data = await response.json();
            localStorage.setItem("token", data.token);
            console.log("Logged in successfully", data);
        } catch {
            setError("Failed to log in");
        }
        setLoading(false);
    }

    return (
        <div style={{maxWidth: 400, margin: "100px auto"}}>
            <h2>Eventsun Login</h2>

            <form onSubmit={submit}>
                <input
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                <br/><br/>

                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <br/><br/>

                <button disabled={loading}>
                    {loading ? "Loading..." : "Login"}
                </button>

                {error && <p style={{color: "red"}}>{error}</p>}
            </form>
        </div>
    );
}