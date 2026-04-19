import { Component } from 'react';

export class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, info) {
        console.error('[ErrorBoundary]', error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    minHeight: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#08090a',
                    color: '#f7f8f8',
                    padding: '2rem',
                    textAlign: 'center',
                }}>
                    <div style={{
                        width: 56,
                        height: 56,
                        borderRadius: 16,
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        marginBottom: 20,
                    }}>⚠</div>
                    <h1 style={{ fontSize: 18, fontWeight: 900, letterSpacing: '0.05em', textTransform: 'uppercase', margin: '0 0 8px' }}>
                        Something went wrong
                    </h1>
                    <p style={{ fontSize: 12, color: '#62666d', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 24 }}>
                        {this.state.error?.message || 'Unexpected error'}
                    </p>
                    <button
                        onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = '/'; }}
                        style={{
                            padding: '10px 24px',
                            background: '#5e6ad2',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 10,
                            fontSize: 11,
                            fontWeight: 900,
                            letterSpacing: '0.08em',
                            textTransform: 'uppercase',
                            cursor: 'pointer',
                        }}
                    >
                        Return Home
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}
