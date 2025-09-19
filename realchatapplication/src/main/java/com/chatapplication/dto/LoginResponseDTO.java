package com.chatapplication.dto;

public class LoginResponseDTO {

	private String token;
	private UserDTO userDTO;

	// Default constructor
	public LoginResponseDTO() {
	}

	// All-args constructor
	public LoginResponseDTO(String token, UserDTO userDTO) {
		this.token = token;
		this.userDTO = userDTO;
	}

	// Getters and setters
	public String getToken() {
		return token;
	}

	public void setToken(String token) {
		this.token = token;
	}

	public UserDTO getUserDTO() {
		return userDTO;
	}

	public void setUserDTO(UserDTO userDTO) {
		this.userDTO = userDTO;
	}

	// Static Builder class
	public static class Builder {
		private String token;
		private UserDTO userDTO;

		public Builder token(String token) {
			this.token = token;
			return this;
		}

		public Builder userDTO(UserDTO userDTO) {
			this.userDTO = userDTO;
			return this;
		}

		public LoginResponseDTO build() {
			return new LoginResponseDTO(token, userDTO);
		}
	}

	// Helper method to start builder
	public static Builder builder() {
		return new Builder();
	}
}
