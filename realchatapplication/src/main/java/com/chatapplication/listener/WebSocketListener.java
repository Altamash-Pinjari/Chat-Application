package com.chatapplication.listener;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import com.chatapplication.entity.ChatMessage;
import com.chatapplication.service.UserService;

@Component
public class WebSocketListener {

	@Autowired
	private UserService userService;

	@Autowired
	private SimpMessageSendingOperations messagingTemplate;

	private static final Logger logger = LoggerFactory.getLogger(WebSocketListener.class);

	@EventListener
	public void handleWebsocketConnectListener(SessionConnectedEvent event) {
		logger.info("Connected to websocket");
	}

	@EventListener
	public void handleWebsocketDisconnectListener(SessionDisconnectEvent event) {
		StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());

		if (headerAccessor.getSessionAttributes() != null) {
			Object usernameObj = headerAccessor.getSessionAttributes().get("username");
			if (usernameObj != null) {
				String username = usernameObj.toString();

				userService.setUserOnlineStatus(username, false);

				logger.info("User disconnected from websocket: {}", username);

				ChatMessage chatMessage = new ChatMessage();
				chatMessage.setType(ChatMessage.MessageType.LEAVE);
				chatMessage.setSender(username);
				messagingTemplate.convertAndSend("/topic/public", chatMessage);
			} else {
				logger.warn("Session disconnected but username not found. SessionId={}", event.getSessionId());
			}
		} else {
			logger.warn("No session attributes on disconnect. SessionId={}", event.getSessionId());
		}
	}

}
