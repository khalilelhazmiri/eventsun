import {useState} from "react";
import * as React from "react";
import {Button} from "@/components/ui/button.tsx";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle
} from "@/components/ui/card.tsx";
import {Label} from "@radix-ui/react-label";
import {Input} from "@/components/ui/input.tsx";
import {Alert, AlertDescription, AlertTitle} from "@/components/ui/alert.tsx";
import {AlertCircleIcon} from "lucide-react";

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
        <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Card Title</CardTitle>
                        <CardDescription>Card Description</CardDescription>
                        <CardAction>Card Action</CardAction>
                    </CardHeader>
                    <CardContent>
                        <p>Card Content</p>
                    </CardContent>
                    <CardFooter>
                        <p>Card Footer</p>
                    </CardFooter>
                </Card>
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle>Login to your account</CardTitle>
                        <CardDescription>
                            Enter your email below to login to your account
                        </CardDescription>
                        <CardAction>
                            <Button variant="link">Sign Up</Button>
                        </CardAction>
                    </CardHeader>
                    <form onSubmit={submit}>
                        <CardContent className="pb-8">

                            <div className="flex flex-col gap-6">
                                <div className="grid w-full items-center gap-3">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={email}
                                        placeholder="m@example.com"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <div className="flex items-center">
                                        <Label htmlFor="password">Password</Label>
                                        <a
                                            href="#"
                                            className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
                                        >
                                            Forgot your password?
                                        </a>
                                    </div>
                                    <Input id="password" type="password" value={password}
                                           placeholder={"Enter your password"}/>
                                </div>
                            </div>

                        </CardContent>
                        <CardFooter className="flex-col gap-2">
                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? "Loading..." : "Login"}
                            </Button>
                            <Button variant="outline" className="w-full">
                                Login with Google
                            </Button>
                            {error &&
                                <Alert variant="destructive">
                                    <AlertCircleIcon/>
                                    <AlertTitle>{error}</AlertTitle>
                                    <AlertDescription>
                                        <p>Please verify your email and password and try again.</p>
                                    </AlertDescription>
                                </Alert>
                            }
                        </CardFooter>
                    </form>
                </Card>
            </div>

        </div>
    );
}