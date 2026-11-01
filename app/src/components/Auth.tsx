import { useEffect } from "react";
import "./Auth.css";
import { initAuthDom } from "./authDom.js";
import './authDom.js'; // tän voi poistaa

export default function Auth() {
  useEffect(() => {
    initAuthDom();
  }, []);

  return (
<div className="auth-body">
  <button
    className="light-bulb"
    id="theme-toggle"
    type="button"
    aria-label="Toggle dark mode"
    title="Toggle theme"
  >
    <i className="fa-solid fa-lightbulb" aria-hidden="true"></i>
  </button>

  <header className="auth-header"></header>

  <section className="wrap">
    <div className="input-wrap" id="auth-card">
      <div className="border-body2" id="st2" aria-hidden="true"></div>
      <div className="border-body2" id="nd2" aria-hidden="true"></div>
      <div className="input-ring" aria-hidden="true"></div>

      <h1 className="input-title" id="auth-title">
        LO<span className="high">G</span>IN
      </h1>

      <form className="interactive-wrap" id="flip">
        <input
          className="input-email"
          id="auth-email"
          name="email"
          type="email"
          placeholder="&#xf0e0;  Email address"
          required
        />

        <div className="pwd-field">
          <input
            className="input-pwd"
            id="auth-password"
            name="password"
            type="password"
            placeholder="&#xf023;  Password"
            required
          />
          <button
            className="pwd-toggle"
            id="pwd-toggle"
            type="button"
            aria-label="Show password"
            title="Show password"
          >
            <i className="fa-solid fa-eye" aria-hidden="true"></i>
          </button>
        </div>

        <input
          className="input-confirm"
          id="auth-confirm"
          name="confirm"
          type="password"
          placeholder="&#xf023;  Confirm password"
          hidden
        />

        <div className="remember-wrap">
          <div
            className="slider"
            id="remember-slider"
            role="switch"
            aria-checked="false"
            aria-labelledby="remember-label"
          >
            <div className="slider-bolt"></div>
          </div>
          <label className="label-r" id="remember-label">Remember me</label>
          <button className="label-f" id="forgot-password" type="button">
            Forgot password?
          </button>
        </div>

        <p
          className="form-message"
          id="form-message"
          role="status"
          aria-live="polite"
        ></p>

        <button className="input-btn" id="auth-submit" type="submit">
          <span className="btn-label" id="auth-submit-label">Sign In</span>
        </button>

        <p className="label-s">
          Don't have an account?
          <strong id="auth-mode-toggle" role="button"
            >Sign up </strong>
        </p>
      </form>
    </div>
  </section>
      </div>
      
  );
}
